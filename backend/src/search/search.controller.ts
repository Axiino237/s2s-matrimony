import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { Public, RequirePermissions } from '../common/decorators/rbac.decorator';
import { Permission } from '../common/enums/rbac.enum';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get('locations/countries')
  @ApiOperation({ summary: 'Get all active countries' })
  async getCountries() {
    return this.searchService.getCountries();
  }

  @Public()
  @Get('locations/states')
  @ApiOperation({ summary: 'Get states for a country' })
  async getStates(@Query('country') country?: string, @Query('countryId') countryId?: string) {
    return this.searchService.getStates(countryId || country);
  }

  @RequirePermissions(Permission.MEMBER_SEARCH)
  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Search profiles by age, gender, community, location, etc.' })
  async search(@Query() query: any, @Req() req?: any) {
    if (!query.excludeUserId && !query.userId) {
      query.excludeUserId = req?.user?.sub || req?.user?.id;
    }
    return this.searchService.searchProfiles(query);
  }
}

